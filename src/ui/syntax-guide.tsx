// ----------------------------------------------------------------------------------------------
// SYNTAX GUIDE (session 19)
// Hard-coded copy of the user-facing template syntax guide, shown in-app via the Settings page's
// "Syntax Guide" link (see renderSettingsView). This is now the PRIMARY source of truth for
// template syntax documentation, per explicit direction -- Documentation/User Docs/
// template-syntax-guide.txt is no longer updated automatically going forward; this constant is
// updated instead whenever template syntax changes. Kept as one large template literal so it reads
// (and is edited) exactly like the plain-text file it was copied from -- the one character that
// needed escaping is the literal "${{" in the price example below (a template literal's own
// interpolation trigger), escaped as "\${{" so it renders as literal text instead of being parsed
// as a JS expression.
// ----------------------------------------------------------------------------------------------
const SYNTAX_GUIDE_TEXT = `TEMPLATE TO TEXT -- SYNTAX GUIDE
=================================

This is a reference for the {{ }} template language used to turn your selected products
and notes into text files. Write your template body once, and it runs once per output
file -- how many files that is depends on the File Break setting (see section 12).

Every token is written inside double curly braces: {{ product.title }}
Spacing inside the braces doesn't matter: {{product.title}} works the same way.


1. PRODUCT AND VARIANT FIELDS
------------------------------
{{ product.title }}            Product title
{{ product.handle }}           Product handle (URL slug)
{{ product.vendor }}           Vendor
{{ product.productType }}      Product type
{{ product.status }}           Status (active, draft, archived)
{{ product.description }}      Description
{{ product.tags }}             Tags, comma-separated
{{ product.totalInventory }}   Total inventory across all variants
{{ product.priceMin }}         Lowest variant price
{{ product.priceMax }}         Highest variant price
{{ product.currencyCode }}     Currency code (e.g. USD)
{{ product.createdAt }}        Created date/time
{{ product.updatedAt }}        Last updated date/time
{{ product.note }}             The note you typed for this product (blank if none)
{{ product.length }}           How many variants this product has

{{ variant.title }}            Variant title
{{ variant.sku }}              SKU
{{ variant.price }}            Price
{{ variant.compareAtPrice }}   Compare-at price
{{ variant.costPerItem }}      Cost per item
{{ variant.barcode }}          Barcode
{{ variant.inventoryQuantity }} Inventory for this specific variant

{{ product.compareAtPrice }} and {{ product.costPerItem }} also work -- outside a
variant loop they report the first variant's values.

Example:
  {{ product.title }} ({{ product.vendor }}) -- {{ variant.sku }}, \${{ variant.price }}
  -->  Blue Mug (Acme Co) -- MUG-BLU-01, $12.00


2. METAFIELDS
-------------
{{ product.metafield.NAMESPACE.KEY }}

Example:
  {{ product.metafield.custom.material }}
  -->  Ceramic

Use "Insert variable" in the editor to pick from every metafield your loaded products
actually have -- it fills in the namespace and key for you.

Don't know which metafields a product has, or want every one of them? Loop over them
instead -- see the metafields loop in section 8.


3. DATE, TIME, AND SHOP TOKENS
--------------------------------
{{ time=FORMAT }}     Formats the date/time this download was made, however you like.
{{ primaryDomain }}   Your shop's domain -> myshop.myshopify.com

Build FORMAT out of these letters (repeat a letter to change how it's shown):
  d / dd            day of month              -> 3 / 03
  ddd / dddd        weekday name              -> Tues / Tuesday
  M / MM            month number              -> 3 / 03
  MMM / MMMM        month name                -> Mar / March
  y / yy / yyyy     year                      -> 26 / 26 / 2026
  h / hh            hour, 12-hour clock       -> 6 / 06
  H / HH            hour, 24-hour clock       -> 6 / 06
  m / mm            minutes                   -> 5 / 05
  s / ss            seconds                   -> 7 / 07
  t / tt            AM or PM                  -> A / AM

Anything else in FORMAT (spaces, commas, dashes, slashes, colons) is printed as-is. Put text
in quotes if it happens to clash with one of the letters above, e.g. {{ time='at' h:mm tt }}.

Examples:
  {{ time=MM/dd/yyyy }}                    -->  03/03/2026
  {{ time=h:mm tt }}                       -->  6:30 AM
  {{ time=dddd, MMMM d, yyyy }}            -->  Tuesday, March 3, 2026

All files generated in one download share the same date/time.

The older {{ day }} / {{ month }} / {{ year }} / {{ day.week }} / {{ month.name }} /
{{ year.short }} tokens are retired -- use {{ time=FORMAT }} instead (see the table above for
the equivalent letters: dd, MM, yyyy, ddd, MMM, yy).


4. WHITESPACE TOKENS
---------------------
{{ /return }}   A real line break
{{ /space }}    A single space
{{ /tab }}      A tab character (for tab-separated .tsv output)

Use these when you need whitespace somewhere that would otherwise get trimmed, such as
inside a wrap block's delineator (see section 12).

Trimming newlines around a tag -- like Liquid's {%- -%}:
{-{ ... }}   Removes the newline just BEFORE the tag (plus any indentation in front of it)
{{ ... }-}   Removes the newline just AFTER the tag (plus any spaces before that newline)
Use {-{ at the start and }-} at the end of any token or block tag -- variables, #if, loops,
comments -- so a tag that sits on its own line leaves no blank line behind. Both can be used
on the same tag: {-{ x }-}. Only ONE newline is removed on each side, and only when it is
directly next to the tag.
  {{ #tags.foreach t, i=0 }-}
  {{ tag }}
  {-{ /tags.foreach }}
  -->  abc   (instead of a blank line before and after every tag)


5. VARIABLES AND MATH
----------------------
Any word can be a variable. Seven short names (i, j, k, l, x, y, z) are offered as
shortcuts, but any name works as long as it isn't one of the reserved words used by
the tags below (if, while, wrap, repeat, replace, chop, index, insert, comment, length,
time, tag, break, skip, and a few tag-parameter names like direction/delineator/drop/
replacement).

Assign:      {{ x = 5 }}          (writes nothing to the output)
Read:        {{ x }}              (outputs the current value)
Equation:    {{ = {{x}} + 1 }}    Always start an equation with =, and always wrap a
                                   variable being used in an equation in its own {{ }}.

Supported operators: + - * / % ^ (and parentheses).

Results are shown to 15 significant digits, so tiny computer rounding errors disappear:
{{ = 0.1 + 0.2 }} gives 0.3, {{ = 10/3 }} gives 3.33333333333333. To keep a set number of
decimals use {{ #case=f2 }}...{{/case}} (round down) or {{ #case=r2 }}...{{/case}} (round to
nearest); see Case in section 9. A division by zero shows an error marker (inside an {{ #if }}
condition it counts as empty, so the condition is FALSE).

Example:
  {{ x = 3 }}
  {{ x = {{ ={{x}}*2 }} }}
  Total: {{ x }}
  -->  Total: 6

A variable's value can also be a whole text-tool block (Replace, Chop, an If block, ...), which
lets you "clean up" a string in one place at the top of your template and reuse the cleaned
version everywhere else. Reassigning the SAME variable from its own current value chains multiple
tools together:
  {{ title = {{ #replace=&, replacement=and }}{{ product.title }}{{/replace}} }}
  {{ title = {{ #replace=/, replacement=- }}{{ title }}{{/replace}} }}
  ... use {{ title }} anywhere below, with both replacements already applied ...

Want a variable name that's GUARANTEED never to clash with a reserved word (now or in any future
update)? Start it with $:
  {{ $title = 5 }}     Assign
  {{ $title }}         Read
A name starting with $ is never checked against the reserved-word list at all -- it can't collide
with "length", "time", or any word a future tool might reserve. This is entirely optional: bare
names ({{ x }}) work exactly as before and always will. Use "Assign variable ($, collision-safe)"
in the editor's Insert menu to insert one.


6. BOOLEAN CONDITIONS
-----------------------
{{ TRUE != FALSE }}   ->  TRUE
{{ 3 > 2 }}            ->  TRUE
{{ {{ product.vendor }} == Acme Co }}
{{ {{x}} >= 10 && {{y}} < 5 }}

Operators: == != < > <= >= && || !   Group with parentheses: {{ (A || B) && C }}
A condition with no comparison at all is just checked for "truthy" (non-empty,
non-zero, and not literally FALSE or 0).

Inside a condition (or an equation), a field or variable must be wrapped in its own
{{ }}. Block tools such as {{ #length }}...{{/length}} and {{ #replace }}...{{/replace}}
work there too:
  {{ #if={{ #length }}{{ product.handle }}{{/length}} < 100 }}short{{ /if }}
  {{ = {{ #length }}{{ product.title }}{{/length}} * 2 }}


7. IF / ELSE
-------------
{{ #if=CONDITION }}
  ...shown when TRUE...
{{ #else }}
  ...shown when FALSE...
{{ /if }}

  -if (bool expr, required): tested once; TRUE shows the first branch, FALSE shows {{ #else }}'s
   branch (or nothing, if there is no {{ #else }})
  !if: a malformed or empty condition counts as FALSE

Example:
  {{ #if={{ product.totalInventory }} > 0 }}
  In stock
  {{ #else }}
  Out of stock
  {{ /if }}

{{ #else }} is optional. If blocks can be nested inside each other and inside loops.

Else if -- {{ #ifelse=CONDITION }} adds another branch to an open {{ #if }}, tried in order after
the first condition; the first TRUE branch is shown and the rest are skipped. Use it as many times
as you need before the optional {{ #else }}; a single {{ /if }} closes the whole chain:
  {{ #if={{ n }} >= 90 }}A
  {{ #ifelse={{ n }} >= 80 }}B
  {{ #ifelse={{ n }} >= 70 }}C
  {{ #else }}F
  {{ /if }}
  -ifelse (bool expr, required): same rules as {{ #if }} (block tools and tokens work inside it)
  !ifelse: only valid between an {{ #if }} and its {{ #else }}; anywhere else it is shown as text


8. LOOPS
---------

8a. Variant loop -- steps through the current product's in-scope variants:
  -l (var name = start int, optional): which variable holds the step counter, and its
   starting value. Default: l=0
  !l: a product with no variants renders the inner content zero times
  -LABEL (word right after ".foreach", optional): purely cosmetic, not bound to anything --
   the loop item is always read via {{ variant.* }} no matter what LABEL you use, or omit it
  Ex:
  {{ #variants.foreach v, l=0 }}
  {{ variant.title }}: {{ variant.price }}
  {{/variants.foreach}}

8b. Tags loop -- steps through the current product's tags:
  -i (var name = start int, optional): which variable holds the step counter, and its
   starting value. Default: i=0
  !i: a product with no tags renders the inner content zero times
  -LABEL (word right after ".foreach", optional): purely cosmetic, same as the variant loop's
  Ex:
  {{ #tags.foreach tag, i=0 }}
  #{{ tag }}
  {{/tags.foreach}}

8c. Selection loops -- step through your whole selection (used with File Break set to
    "Selection", see section 12).
  -selection.foreach (product / note / object, optional word right after the tag): what to
   iterate. Default (or "product"/"products"): products only. "note"/"notes": notes only.
   "object"/"objects": products, then notes
  -i (var name = start int, optional): which variable holds the step counter, and its
   starting value. Default: i=0
  -skip_first (bool, optional): TRUE skips rendering the first iteration's content (still
   counts it toward the counter). Default: FALSE
  -skip_last (bool, optional): TRUE skips rendering the last iteration's content. Default: FALSE
  Ex:
    {{ #selection.foreach product, i=0 }}
    {{ i }}. {{ product.title }} -- {{ product.handle }}
    {{/selection.foreach}}
    -->  0. Blue Mug -- blue-mug
         1. Red Mug -- red-mug

8d. Metafields loop -- steps through the current product's metafields:
  -i (var name = start int, optional): which variable holds the step counter, and its
   starting value. Default: i=0
  !i: a product with no metafields renders the inner content zero times
  -LABEL (word right after ".foreach", optional): purely cosmetic, same as the variant loop's
  Ex:
  {{ #metafields.foreach mf, i=0 }}
  {{ mf.namespace }}.{{ mf.key }}: {{ mf.value }}
  {{/metafields.foreach}}
  -->  custom.material: Ceramic
       custom.color: Blue

8e. While loop -- repeats while a condition is true; you control your own counter:
  -while (bool expr, required): re-tested before every step; the loop stops the first time
   this is FALSE
  !while: runs up to a hard safety cap of 10,000 steps even if the condition never becomes
   FALSE, so a mistyped condition can't hang a render forever
  Ex:
  {{ x = 1 }}
  {{ #while={{x}}<5 }}
  {{ x }},
  {{ x = {{ ={{x}}+1 }} }}
  {{/while}}
  -->  1,2,3,4,

Every loop supports {{ break }} (stop the loop now) and {{ skip }} (skip just this
one iteration) -- almost always used inside an {{ #if=... }} check.


9. TEXT TOOLS
--------------
Below, each argument is listed as -argument (type): what it means, followed by a ! line
noting what happens if it's left out or given something invalid. Args with no default shown
are required; everything else is optional.

Length -- character count of the (fully rendered) inner content:
  No arguments.
  Ex:
  {{ #length }}{{ product.title }}{{/length}}
  -->  8   (for "Blue Mug")

Chop -- keep everything up to where a condition first becomes true, walking one
character at a time:
  -chop (bool expr, required): tested at each step, with the step counter (j by default)
   bound to the current position
  !chop: if the condition never becomes true, the whole (unchopped) content is returned; a
   malformed condition counts as FALSE at every step
  -direction (L or R): L (default) walks left-to-right, keeping the FRONT of the text; R
   walks right-to-left, keeping the BACK
  -j (var name = start int): which variable holds the step counter, and its starting value.
   Default: j=0
  Ex:
  {{ #chop={{ {{j}}==3 }}, direction=L, j=0 }}{{ product.title }}{{/chop}}
  -->  "Blu"  (first 3 characters; direction=R walks from the right instead)

Repeat -- output the inner content N times:
  -repeat (positive int, required): number of times to repeat the inner content
  !repeat: a missing, non-integer, or less-than-1 count renders nothing; a count of exactly
   1 renders the content once, unchanged
  -delineator (str): string inserted between repeated copies. Default: none
  Ex:
  {{ #repeat=3, delineator=; }}{{ product.sku }}{{/repeat}}
  -->  SKU1;SKU1;SKU1

Replace -- substitute every occurrence of a substring in the inner content with another:
  -replace (str, required): the exact text to find (a literal substring match, never a
   pattern/regex)
  !replace: an empty or missing SEARCH is a no-op -- the inner content is returned unchanged
  -replacement (str): the text to put in its place. Default: none (deletes SEARCH)
  Ex:
  {{ #replace=$, replacement=&dollar; }}Was \${{ product.price }} now \${{ product.compareAtPrice }}!{{/replace}}
  --> Was &dollar;10.00 now &dollar;8.00!
  {{ #replace=aba, replacement=y }}ababab{{/replace}}
  --> ybab

Case -- change the capitalization of the inner content:
  -case (name, required): one of
     upper      ALL CAPITALS            lower      all lower case
     title      Each Word Capitalized   sentence   First word of each sentence capitalized
     swap       upper becomes lower and lower becomes upper
     camel      blueMugName             pascal     BlueMugName
     snake      blue_mug_name           kebab      blue-mug-name
     constant   BLUE_MUG_NAME
     code-39    for Code 39 barcodes: upper case, leading/trailing spaces removed, each run of
                spaces becomes one -, accents are folded (e becomes e), and every character a
                Code 39 barcode cannot carry is removed (it carries A-Z 0-9 - . $ / + % only)
     ascii      plain ASCII: accents folded, curly quotes and long dashes made plain, anything
                else outside ASCII dropped
   Escaping -- makes a value safe to put inside a file of that format, so a comma, quote, line
   break or < in product data is read as text instead of breaking the file:
     csv        CSV field: wrapped in double quotes (with inner " doubled) only when it contains a
                comma, quote, line break or leading/trailing space; otherwise unchanged
     csv-quoted CSV field, always wrapped in double quotes
     tsv        tabs and line breaks inside the value become a space (TSV has no quoting)
     json       for inside a JSON string: " \\ line breaks and tabs escaped (write the surrounding
                quotes yourself)
     html       & < > " ' become &amp; &lt; &gt; &quot; &#39;
     xml        & < > " ' become &amp; &lt; &gt; &quot; &apos;
     url        for inside a link: every character a URL treats specially is percent-encoded
   Decimals -- for a number (text that is not a number is left unchanged):
     fN         rounded DOWN to N decimals, always showing N decimals: f0 is floor (3.9 -> 3),
                f2 of 12.5 is 12.50. N can come from a variable: {{ #case=f{{ d }} }}
     rN         rounded to the nearest with N decimals (halves away from zero): r2 of 1.005 is 1.01
  !case: an unknown name shows a visible error marker listing the choices
  Ex:
  {{ #case=upper }}{{ product.title }}{{/case}}
  -->  BLUE MUG
  {{ #case=code-39 }}  Blue Mug & Co's  {{/case}}
  -->  BLUE-MUG-COS
  {{ #case=kebab }}Blue Mug Name{{/case}}
  -->  blue-mug-name
  {{ #case=csv }}Mug, Blue (12 oz){{/case}},{{ #case=csv }}MUG-1{{/case}}
  -->  "Mug, Blue (12 oz)",MUG-1
  {"title": "{{ #case=json }}12" Ruler{{/case}}"}
  -->  {"title": "12\\" Ruler"}
  https://example.com/search?q={{ #case=url }}Blue Mug & Co{{/case}}
  -->  https://example.com/search?q=Blue%20Mug%20%26%20Co
  {{ #case=f2 }}{{ = 10/3 }}{{/case}}
  -->  3.33

Strip -- remove one kind of character from the inner content:
  -strip (name, required): what to remove, one of
     upper        upper case letters       lower       lower case letters
     number       digits 0-9               letter      every letter
     symbol       punctuation, currency, math and similar signs (apostrophes, colons,
                  semicolons, dashes, ampersands, $, %, brackets ...) -- letters, digits and
                  spaces are kept
     space        every space, tab and line break
     extra-space  runs of spaces/line breaks become one space, and both ends are trimmed
     newline      line breaks become a single space, and both ends are trimmed
     accent       accents removed, letters kept (e becomes e)
     non-ascii    everything outside plain ASCII
     html         HTML tags removed and the common entities (&amp; &lt; &gt; &quot; &nbsp;) decoded
  !strip: an unknown name shows a visible error marker listing the choices
  Ex:
  {{ #strip=symbol }}It's a: test; x-y{{/strip}}
  -->  Its a test xy
  {{ #strip=number }}SKU-123{{/strip}}
  -->  SKU-
  {{ #case=code-39 }}{{ #strip=symbol }}{{ product.title }}{{/strip}}{{/case}}
  -->  BLUE-MUG   (blocks nest: the inner one runs first)

Index -- one character of the inner content, by position:
  -index (int, required): 0-based position; negative counts back from the end (-1 is the
   last character)
  !index: a missing, non-numeric, or out-of-range position renders nothing
  Ex:
  {{ #index=-1 }}{{ product.title }}{{/index}}
  -->  "g"  (last letter of "Blue Mug")

Insert -- splice the inner content into the SURROUNDING output at a character position:
  -insert (int, required): the splice point. N >= 0 counts characters INTO the text that
   follows this block; N < 0 counts characters back from the end of the text that precedes it
  !insert: a missing or non-integer position leaves the surrounding text unchanged and
   discards the inner content
  -drop (bool): what happens when N falls outside the surrounding text's range. FALSE
   (default) clamps to the nearest end and still inserts the content; TRUE discards the
   inner content instead
  Ex:
  {{ #insert=0, drop=FALSE }}>> {{/insert}}Blue Mug
  -->  >> Blue Mug

Wrap -- break long text into fixed-width lines:
  -wrap (positive int, required): max characters per line (the first, unnamed argument)
  !wrap: a missing, non-integer, or non-positive value leaves the inner content completely
   unwrapped
  -min_wraps (int): pad with extra empty lines until at least this many lines exist. 0 or
   omitted = no minimum
  -max_wraps (int): stop wrapping after this many lines -- any remaining text is appended,
   unwrapped, onto the last line. 0 or omitted = no maximum
  -hard (bool): FALSE (default) breaks only at word boundaries (a word longer than the line
   width overflows it); TRUE breaks at the exact character width, mid-word if needed
  -delineator (str): string inserted between lines. Default: none -- use {{ /return }} for a
   real line break
  Ex:
  {{#wrap=10, min_wraps=0, max_wraps=0, hard=FALSE, delineator={{ /return }}}}{{ product.description }}{{/wrap}}
  --> The Best New
      Product
  {{#wrap=10, min_wraps=4, max_wraps=0, hard=FALSE, delineator= / }}{{ product.description }}{{/wrap}}
  --> The Best /New /Product//
  {{#wrap=10, min_wraps=0, max_wraps=1, hard=FALSE, delineator= / }}{{ product.description }}{{/wrap}}
  --> The Best /New Product
  {{#wrap=3, max_wraps=0, hard=TRUE, delineator=, }}{{ product.description }}{{/wrap}}
  --> The, Be,st ,New, Pr,odu,ct

10. COMMENTS
-------------
{{ #comment }}
This text is stripped out before the template runs. Use it for notes to yourself.
{{ /comment }}


11. SELECTION-WIDE TOKENS
---------------------------
{{ selection.length }}                     Number of products selected
{{ selection.first.product.handle }}       A field from the FIRST product/variant
{{ selection.last.product.handle }}        A field from the LAST product/variant

{{ selection.curr.type }}                  What the object currently rendering is:
{{ selection.next.type }}                  "product", "variant", or "note"
{{ selection.prev.type }}
{{ selection.next.product.title }}         A field from the NEXT object in sequence
{{ selection.prev.product.title }}         A field from the PREVIOUS object
{{ selection.curr.note }}                  That object's own note, whatever kind of
{{ selection.next.note }}                  object it is -- product, variant, or a
{{ selection.prev.note }}                  free-standing note -- with no need for a
{{ selection.first.note }}                 .product. or .variant. in between
{{ selection.last.note }}

selection.next / selection.prev resolve to nothing when there is no next/previous
object (the first or last item). These are especially useful with Merge IF (section
13) to decide whether the next object belongs in this file or a new one.


12. FILE BREAK -- HOW MANY FILES YOU GET
-------------------------------------------
Every template has a File Break setting, chosen in the editor:

  Variant     One file per variant (the default)
  Product     One file per product, regardless of variant count
  Note        One file per note
  Object      One file per product AND per note, in the order you added them
  Selection   One file total, with a {{ #selection.foreach }} looping over everyone
              inside it

Pick the mode that matches what you're building: a packing slip per variant, a
product sheet per product, a single combined order sheet, etc.


13. MERGE IF -- COMBINING FILES CONDITIONALLY
------------------------------------------------
Below the File Break setting is a "Merge IF:" condition. Can be used to modify the file
break behavior. If evaluates to TRUE, the next file's text will be appended to the
current file's text. If Empty or FALSE, the files do not merge. Can use variables,
functions, and other objects in the selection using commands.

Example -- keep appending products to the same file as long as the next one has the
same vendor, only starting a new file when the vendor changes:
  {{ selection.next.product.vendor }} == {{ selection.curr.product.vendor }}

Leave this blank for the ordinary one-file-per-object behavior described above.


14. GLOBAL VARIABLES
---------------------
{{ $global:NAME }}

A global variable is defined once, shop-wide, in Settings under "Global Vars" -- not inside any
one template. Give it a Title (the NAME you'll reference) and a Value (the text/template snippet
it should evaluate to), then reference it from any template with {{ $global:NAME }}. It's replaced
with that global's own text right there, evaluated the same way the rest of your template is -- so
a global's value can itself contain other tokens, loops, if-blocks, anything a template body can.

Global variables are READ-ONLY inside a template: {{ $global:NAME = VALUE }} does nothing but show
an error marker. Change a global's value on its own Settings page, not from inside a template.

A global's own Value can use other globals, to any depth: {{ $global:NAME }} inside a global is
expanded the same way. A global may also be used anywhere a token can be -- inside an {{ #if }}
condition, inside the options or the content of a function, inside an equation:
  {{ #if={{ #length }}{{ $global:code }}{{/length}} > 10 }}long{{ #else }}short{{ /if }}
  {{ #case=upper }}{{ $global:title }}{{/case}}

Safety limit: a global that uses itself (directly, or through other globals) would expand forever,
so expansion stops after 2000 expansions, about 2 MB of text or about 2 seconds, and each
reference still unexpanded shows a visible error marker instead.

A NAME that doesn't match any defined global shows an error marker rather than silently rendering
nothing, so a typo is easy to spot.

Every {{ must have its }}: a global (or template) with an opening pair of double curly braces and
no closing pair, or a stray closing pair, would close the tag around it when expanded and eat the
text next to it. A global like that is replaced by an error marker, and the editors for globals
and templates show a warning while you type.

The editors also warn about an unrecognized function: a {{ #name }} or {{ /name }} tag that is not
one of the functions in this guide (usually a typo, or a function written without its =). Such a
tag is printed as plain text.

Example: a global titled "signature" with value "Thanks for shopping with us!" -- referencing
{{ $global:signature }} in any template outputs "Thanks for shopping with us!" wherever it's placed.


15. SEARCHING PRODUCTS (the search box on the main page)
---------------------------------------------------------
The search runs as you type (after a short pause), and again when you press Search or leave
the box. It combines Shopify's own product search with the products this app has already
loaded this session (so a word that only appears in a metafield value is found too).

  red mug               AND -- a space means both words must match
  red AND mug           the same thing; AND is optional
  red OR blue           OR -- either word (write OR in capital letters)
  -sale                 NOT -- leave out products that match "sale"
  NOT sale              the same thing
  "red mug"             an exact phrase (single quotes work too)
  (red OR blue) mug     parentheses group, so this is (red or blue) AND mug
  red OR blue -sale     = (red) OR (blue AND NOT sale) -- AND binds tighter than OR; use
                        parentheses when you mean something else: (red OR blue) -sale

A plain word matches if it appears anywhere in the title, handle, vendor, product type,
tags, SKUs, the product's note or ANY metafield value. Case does not matter.

Field filters narrow a word to one field:
  title:mug  handle:red-mug  sku:ABC-1  barcode:123  (contains the text)
  vendor:"Acme Co"  product_type:Mug  tag:sale  status:active  (the whole value, any case)
  metafields.custom.location:"Shelf A4"  (a metafield, by namespace.key)
Other Shopify filters (for example collection_id:123, inventory_total:>0, created_at:>2026-01-01)
are applied by Shopify itself; they work in the search box, but products found only through the
app's own metafield matching are not checked against them.

Pasting a column from Excel or Google Sheets: copy the cells and paste them into the search
box. Each line becomes one alternative, exactly as if you had typed the OR search yourself:
  a / b / c (three cells)   ->   a OR b OR c
Cells containing spaces are put in quotes, blank and repeated cells are dropped, and at most
50 values are used (a note appears under the box if some were left out). Only line breaks
separate values -- tabs do not.

Barcode scanners: a scanner types the code and then presses Enter. Each Enter adds " OR " after
the code, ready for the next scan, so scanning three items gives:
  0123456789 OR 9876543210 OR 5551234567 OR
The search ignores the trailing OR, so results update after every scan. Pressing Enter after
typing a normal search does the same (it just adds a trailing OR you can type over).

Tips: to search several metafields at once, just list the words (red mug) or use OR between
alternatives. Product notes you typed into the selection are searched as well.


QUICK REFERENCE
-----------------
{{ product.FIELD }}                     {{ variant.FIELD }}
{{ product.metafield.NS.KEY }}          {{ product.note }}
{{ time=MM/dd/yyyy }}  {{ time=h:mm tt }}  {{ time=dddd, MMMM d, yyyy }}
{{ primaryDomain }}                     {{ /return }} {{ /space }} {{ /tab }}
{-{ ... }}  {{ ... }-}                  (trim the newline before / after a tag)
{{ x = VALUE }}  {{ x }}                {{ = EXPR }}
{{ $x = VALUE }}  {{ $x }}              (collision-safe variable form)
{{ $global:NAME }}                      (read-only, defined in Settings > Global Vars)
{{ #if=COND }} ... {{ #ifelse=COND }} ... {{ #else }} ... {{ /if }}
{{ #variants.foreach v, l=0 }} ... {{/variants.foreach}}
{{ #tags.foreach tag, i=0 }} ... {{/tags.foreach}}
{{ #metafields.foreach mf, i=0 }} ... {{/metafields.foreach}}
{{ #selection.foreach product/object/note, i=0 }} ... {{/selection.foreach}}
{{ #while=COND }} ... {{/while}}          {{ break }}  {{ skip }}
{{ #length }}TEXT{{/length}}
{{ #chop=COND, direction=L, j=0 }} ... {{/chop}}
{{ #repeat=N, delineator=X }} ... {{/repeat}}
{{ #replace=SEARCH, replacement=REPLACEMENT }} ... {{/replace}}
{{ #case=upper/lower/title/sentence/swap/camel/pascal/snake/kebab/constant/code-39/ascii }} ... {{/case}}
{{ #case=csv/csv-quoted/tsv/json/html/xml/url }} ... {{/case}}   (escape a value for that file format)
{{ #case=f2 }} ... {{/case}}  {{ #case=r2 }} ... {{/case}}        (2 decimals, rounded down / to nearest)
{{ #strip=upper/lower/number/symbol/letter/space/extra-space/newline/accent/non-ascii/html }} ... {{/strip}}
{{ #index=N }} ... {{/index}}
{{ #insert=N, drop=FALSE }} ... {{/insert}}
{{ #wrap=N, min_wraps=0, max_wraps=0, hard=FALSE, delineator=X}} ... {{/wrap}}
{{ #comment }} ... {{ /comment }}
{{ selection.length }}  {{ selection.first.* }}  {{ selection.last.* }}
{{ selection.curr/next/prev.type }}  {{ selection.curr/next/prev.product/variant.FIELD }}
`;

