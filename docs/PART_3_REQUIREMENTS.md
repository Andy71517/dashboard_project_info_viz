**Final Project: Interactive Data Story**
The last phase of this project combines together things from the earlier phases. Using the data you cleaned and the requirements document from Part 2, build an interactive website that tells your data’s story and lets readers explore it. Your requirements document is your specification: the main claim, default view, key interactions, and acceptance criteria you wrote there are what this project is judged against.

**1- What Your Site Must Include**
An authored story. Open with a short sequence of views and text that makes your main claim. A first-time reader should understand your main point before touching any controls.

Interactive exploration. Follow the story with interactive views that let readers test your claim against their chosen filters and slice of the data. Your interactions should implement the exploration tasks from your requirements document, such as filtering, comparing, or drilling down, not interaction added for decoration. Every interaction should respond clearly to user input, and the reader should always be able to tell what they are looking at.

About the data. Include a section that explains the dataset: where it comes from, why it matters, how you combined and cleaned it, and its most important limitations. Draw on your datasheet, but write for a general reader.

Analysis and takeaways. Discuss what the data means. For each view, tell the reader what to notice, and close with your conclusions and what the data cannot tell us.

**2- Technical Requirements**
* Your site may be a single page or a multi-page site with navigation, built with HTML, CSS, and JavaScript.
* Include at least two visualizations that are built in D3, using D3 selections to bind your data to SVG elements. You are not limited to bar charts; choose encodings that fit your data and your claim. Other views may use any library.
* Every chart needs a title, labeled axes with units, and a legend where needed.
* Pay attention to aesthetics: layout, typography, color, and spacing all matter. Use CSS to give the page a clean, consistent design, and spell-check all your writing.
The site loads your processed data from where you host. It must not depend on files on your own computer.
* Host your site on GitHub Pages(https://docs.github.com/en/pages) or any other place you have access to.  You site needs to be live on the day of your presentation, and others in the class should be able to explore it.

**3- Final submission should include:**
* Your HTML, JS, CSS and data source as a single zip file that contains everything. PLEASE DO NOT SEND A WINDOWS based compressed file such as RAR format.
* A PDF guide document the describes the project, your questions you investigate, how you went about finding and cleaning your data, and with the description of each graph and sample views. Basically this is your final report where you provide an overview of the entire work done for the project in a written document.
* A short AI use note describing how you used LLM to produce you work, if you did (This can be at the end of the above PDF file)

**Grading**
Component	Weight
Story: the main claim is clear, supported by the data, and understandable before interaction	20%
Interactivity: interactions implement your exploration tasks and work reliably	20%
Visualization quality: encodings fit the data; labels, axes, and legends are complete; at least two D3 views	20%
Data and analysis writing: source, significance, limitations, and takeaways	15%
Requirements check: acceptance criteria met, or changes justified	15%
Site design and polish: layout, aesthetics, spelling, working hosted site	10%